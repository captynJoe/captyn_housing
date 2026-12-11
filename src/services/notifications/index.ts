import type { ResidentNotificationPreferenceService } from "../residentNotificationPreferenceService.js";
import type {
  PushNotificationPayload,
  PushNotificationService
} from "../pushNotificationService.js";
import type { UserNotification } from "../userSupportService.js";
import type { OutboundMessageService } from "../outboundMessageService.js";
import type { AutomaticMessageKind } from "../automaticMessageRuleService.js";
import type { SmsNotificationService } from "./sms.js";

type NotificationCategory = "rent" | "utility" | "support" | "general";
export type ResidentSmsNotificationKind = AutomaticMessageKind;
type ResidentVerificationStatus = "verified" | "pending_review" | "rejected";

interface ResidentNotificationRecipient {
  userId: string;
  phoneNumber?: string;
  phoneNumbers?: string[];
  roommatePhoneNumbers?: string[];
  buildingName?: string;
  verificationStatus?: ResidentVerificationStatus;
}

interface NotificationDeliveryServiceOptions {
  pushNotificationService: Pick<
    PushNotificationService,
    "isEnabled" | "notifyResidentScope"
  >;
  smsNotificationService: Pick<SmsNotificationService, "isEnabled" | "send"> & {
    getProvider?: SmsNotificationService["getProvider"];
  };
  outboundMessageService?: Pick<OutboundMessageService, "record">;
  residentNotificationPreferenceService: Pick<
    ResidentNotificationPreferenceService,
    "getForUser"
  >;
  allowSystemSms?: (input: {
    notification: UserNotification;
    category: NotificationCategory;
    kind: ResidentSmsNotificationKind;
  }) => boolean;
  resolveRecipient: (scope: {
    buildingId: string;
    houseNumber: string;
  }) => Promise<ResidentNotificationRecipient | null>;
}

function classifyNotification(item: Pick<UserNotification, "source" | "dedupeKey">): NotificationCategory {
  const dedupeKey = String(item.dedupeKey ?? "").trim();
  if (item.source === "rent") {
    return "rent";
  }
  if (
    dedupeKey.startsWith("utility-reminder-") ||
    dedupeKey.startsWith("utility-payment-") ||
    dedupeKey.startsWith("utility-meter-reading-")
  ) {
    return "utility";
  }
  if (item.source === "ticket") {
    return "support";
  }
  return "general";
}

function classifySmsNotificationKind(
  item: Pick<UserNotification, "source" | "dedupeKey">
): ResidentSmsNotificationKind {
  const dedupeKey = String(item.dedupeKey ?? "").trim();

  if (dedupeKey.startsWith("rent-late-fee-")) {
    return "late_fee";
  }
  if (dedupeKey.startsWith("rent-promise-missed-")) return "overdue_notice";
  if (dedupeKey.startsWith("rent-promise-confirmed-") || dedupeKey.startsWith("rent-promise-reminder-") || dedupeKey.startsWith("rent-promise-due-")) return "rent_reminder";

  if (dedupeKey.startsWith("utility-meter-reading-")) {
    return "meter_reading";
  }

  if (
    dedupeKey.startsWith("rent-reminder-overdue-") ||
    dedupeKey.startsWith("utility-reminder-overdue-")
  ) {
    return "overdue_notice";
  }

  if (
    dedupeKey.startsWith("rent-payment-") ||
    dedupeKey.startsWith("utility-payment-")
  ) {
    return "payment_receipt";
  }

  if (dedupeKey.startsWith("rent-reminder-")) {
    return "rent_reminder";
  }

  if (dedupeKey.startsWith("utility-reminder-")) {
    return "utility_reminder";
  }

  return "general";
}

// A house's parent or guardian number gets rent texts only: reminders, overdue
// notices, late fees and rent receipts. Roommates live there, so they get every
// text the tenant gets.
export function reachesParentNumbers(
  item: Pick<UserNotification, "source" | "dedupeKey">
): boolean {
  return classifyNotification(item) === "rent";
}

function isBillingNotification(item: Pick<UserNotification, "source" | "dedupeKey">): boolean {
  const category = classifyNotification(item);
  return category === "rent" || category === "utility";
}

function canReceiveBillingNotifications(
  recipient: ResidentNotificationRecipient | null
): boolean {
  return recipient?.verificationStatus === "verified";
}

function allowSmsForCategory(
  category: NotificationCategory,
  preferences: ReturnType<ResidentNotificationPreferenceService["getForUser"]>
): boolean {
  if (!preferences.smsEnabled) {
    return false;
  }

  if (category === "rent") {
    return preferences.rentEnabled;
  }

  if (category === "utility") {
    return preferences.utilityEnabled;
  }

  if (category === "support") {
    return preferences.supportEnabled;
  }

  return false;
}

const RESIDENT_PORTAL_URL = "https://housing.captyn.shop";
const RESIDENT_PORTAL_SUFFIX = ` ${RESIDENT_PORTAL_URL}`;
const RESIDENT_SMS_MAX_LENGTH = 160;
const RESIDENT_CONCATENATED_SMS_MAX_LENGTH = 306;

function buildSmsBody(notification: UserNotification, buildingName?: string): string {
  const heading = String(buildingName ?? "").replace(/\s+/g, " ").trim();
  const message = String(notification.message ?? "").replace(/\s+/g, " ").trim();
  const body = [heading, message].filter(Boolean).join(" ");
  const dedupeKey = String(notification.dedupeKey ?? "");
  // Overdue notices and payment receipts may run to two SMS so the amounts
  // (including the rent, utilities and total due) are never cut off.
  const maxSmsLength = dedupeKey.startsWith("rent-reminder-overdue-") ||
    dedupeKey.startsWith("rent-promise-due-") ||
    dedupeKey.startsWith("rent-payment-") ||
    dedupeKey.startsWith("utility-payment-") ||
    dedupeKey.startsWith("resident-payment-report-")
    ? RESIDENT_CONCATENATED_SMS_MAX_LENGTH
    : RESIDENT_SMS_MAX_LENGTH;
  const maxBodyLength = maxSmsLength - RESIDENT_PORTAL_SUFFIX.length;
  if (body.length <= maxBodyLength) {
    return `${body}${RESIDENT_PORTAL_SUFFIX}`;
  }

  const headingPrefix = heading ? `${heading} ` : "";
  const messageLength = Math.max(0, maxBodyLength - headingPrefix.length - 3);
  return `${headingPrefix}${message.slice(0, messageLength).trimEnd()}...${RESIDENT_PORTAL_SUFFIX}`;
}

export class NotificationDeliveryService {
  constructor(private readonly options: NotificationDeliveryServiceOptions) {}

  async deliverResidentNotifications(notifications: UserNotification[]): Promise<void> {
    if (notifications.length === 0) {
      return;
    }

    await Promise.allSettled([
      this.deliverPushNotifications(notifications),
      this.deliverSmsNotifications(notifications)
    ]);
  }

  private async deliverPushNotifications(
    notifications: UserNotification[]
  ): Promise<void> {
    if (!this.options.pushNotificationService.isEnabled()) {
      return;
    }

    const grouped = new Map<string, UserNotification[]>();
    for (const item of notifications) {
      const key = `${item.buildingId}::${item.houseNumber}`;
      const current = grouped.get(key) ?? [];
      current.push(item);
      grouped.set(key, current);
    }

    const recipientCache = new Map<string, ResidentNotificationRecipient | null>();

    for (const [key, items] of grouped.entries()) {
      const [first] = items;
      if (!first) {
        continue;
      }

      let recipient = recipientCache.get(key);
      if (recipient === undefined) {
        recipient = await this.options.resolveRecipient({
          buildingId: first.buildingId,
          houseNumber: first.houseNumber
        });
        recipientCache.set(key, recipient);
      }

      const visibleItems = items.filter((item) => {
        if (!isBillingNotification(item)) {
          return true;
        }
        return canReceiveBillingNotifications(recipient);
      });

      if (visibleItems.length === 0) {
        continue;
      }

      const [visibleFirst] = visibleItems;
      if (!visibleFirst) {
        continue;
      }

      const payload: PushNotificationPayload =
        visibleItems.length === 1
          ? {
              title: visibleFirst.title,
              body: visibleFirst.message,
              level: visibleFirst.level,
              tag: visibleFirst.dedupeKey ?? `resident-${visibleFirst.source}`,
              url: "/resident"
            }
          : {
              title: `${visibleItems.length} new resident alerts`,
              body: visibleItems
                .slice(0, 2)
                .map((item) => item.title)
                .join(" • "),
              level: visibleItems.some((item) => item.level === "warning")
                ? "warning"
                : visibleItems.some((item) => item.level === "success")
                  ? "success"
                  : "info",
              tag: `resident-alerts-${visibleFirst.buildingId}-${visibleFirst.houseNumber}`,
              url: "/resident"
            };

      try {
        await this.options.pushNotificationService.notifyResidentScope(
          visibleFirst.buildingId,
          visibleFirst.houseNumber,
          payload
        );
      } catch (error) {
        console.error("Failed to deliver resident push notification batch", {
          buildingId: visibleFirst.buildingId,
          houseNumber: visibleFirst.houseNumber,
          error
        });
      }
    }
  }

  private async deliverSmsNotifications(
    notifications: UserNotification[]
  ): Promise<void> {
    if (!this.options.smsNotificationService.isEnabled()) {
      return;
    }

    const recipientCache = new Map<string, ResidentNotificationRecipient | null>();

    for (const notification of notifications) {
      const scopeKey = `${notification.buildingId}::${notification.houseNumber}`;
      let recipient = recipientCache.get(scopeKey);
      if (recipient === undefined) {
        recipient = await this.options.resolveRecipient({
          buildingId: notification.buildingId,
          houseNumber: notification.houseNumber
        });
        recipientCache.set(scopeKey, recipient);
      }

      if (!recipient?.userId || !recipient.phoneNumber) {
        continue;
      }

      if (
        isBillingNotification(notification) &&
        !canReceiveBillingNotifications(recipient)
      ) {
        continue;
      }

      const preferences = this.options.residentNotificationPreferenceService.getForUser(
        recipient.userId
      );
      const category = classifyNotification(notification);
      if (!allowSmsForCategory(category, preferences)) {
        continue;
      }
      const kind = classifySmsNotificationKind(notification);
      if (
        this.options.allowSystemSms &&
        !this.options.allowSystemSms({ notification, category, kind })
      ) {
        continue;
      }

      const message = buildSmsBody(notification, recipient.buildingName);
      const extraNumbers = [
        ...(reachesParentNumbers(notification) ? recipient.phoneNumbers ?? [] : []),
        ...(recipient.roommatePhoneNumbers ?? [])
      ];
      const phoneNumbers = [...new Set([recipient.phoneNumber, ...extraNumbers]
        .map((phone) => String(phone ?? "").trim())
        .filter(Boolean))].slice(0, 5);
      for (const [index, phoneNumber] of phoneNumbers.entries()) {
        const tag = notification.dedupeKey
          ? `${notification.dedupeKey}-${index + 1}`
          : undefined;
        try {
          await this.options.smsNotificationService.send({
            to: phoneNumber,
            message,
            tag
          });
          this.options.outboundMessageService?.record({
            provider: this.options.smsNotificationService.getProvider?.() ?? "sms",
            source: "system",
            category,
            status: "sent",
            recipientKind: "room",
            recipientUserId: recipient.userId,
            recipientPhone: phoneNumber,
            buildingId: notification.buildingId,
            houseNumber: notification.houseNumber,
            body: message,
            tag
          });
        } catch (error) {
          this.options.outboundMessageService?.record({
            provider: this.options.smsNotificationService.getProvider?.() ?? "sms",
            source: "system",
            category,
            status: "failed",
            recipientKind: "room",
            recipientUserId: recipient.userId,
            recipientPhone: phoneNumber,
            buildingId: notification.buildingId,
            houseNumber: notification.houseNumber,
            body: message,
            tag,
            error: error instanceof Error ? error.message : "SMS delivery failed."
          });
          console.error("Failed to deliver resident SMS notification", {
            userId: recipient.userId,
            buildingId: notification.buildingId,
            houseNumber: notification.houseNumber,
            phoneNumber,
            dedupeKey: notification.dedupeKey,
            error
          });
        }
      }
    }
  }
}

export { EmailNotificationService } from "./email.js";
export { SmsNotificationService } from "./sms.js";
