ALTER TABLE "TenantAgreement"
ADD COLUMN "messageRecipientPhones" JSONB NOT NULL DEFAULT '[]';
