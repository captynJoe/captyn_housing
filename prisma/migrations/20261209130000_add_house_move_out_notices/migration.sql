CREATE TABLE "HouseMoveOutNotice" (
    "id" TEXT NOT NULL,
    "buildingId" TEXT NOT NULL,
    "houseNumber" TEXT NOT NULL,
    "tenancyId" TEXT NOT NULL,
    "residentUserId" TEXT NOT NULL,
    "residentName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "moveOutDate" DATE,
    "issuedByUserId" TEXT,
    "issuedByRole" TEXT NOT NULL,
    "issuedByName" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acknowledgedAt" TIMESTAMP(3),
    "acknowledgedByUserId" TEXT,
    "acknowledgmentNote" TEXT,
    "smsSentCount" INTEGER NOT NULL DEFAULT 0,
    "smsFailedCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "HouseMoveOutNotice_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HouseMoveOutNotice_buildingId_houseNumber_issuedAt_idx"
    ON "HouseMoveOutNotice"("buildingId", "houseNumber", "issuedAt");
CREATE INDEX "HouseMoveOutNotice_residentUserId_issuedAt_idx"
    ON "HouseMoveOutNotice"("residentUserId", "issuedAt");
CREATE INDEX "HouseMoveOutNotice_tenancyId_issuedAt_idx"
    ON "HouseMoveOutNotice"("tenancyId", "issuedAt");

ALTER TABLE "HouseMoveOutNotice"
    ADD CONSTRAINT "HouseMoveOutNotice_buildingId_fkey"
    FOREIGN KEY ("buildingId") REFERENCES "Building"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
