ALTER TABLE "partner_garages"
  ADD COLUMN "type" TEXT NOT NULL DEFAULT 'garage',
  ADD COLUMN "province" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "address" TEXT,
  ADD COLUMN "mapUrl" TEXT,
  ADD COLUMN "visible" BOOLEAN NOT NULL DEFAULT true;

UPDATE "partner_garages"
SET "province" = "khan";

ALTER TABLE "partner_garages"
  ALTER COLUMN "phone" DROP NOT NULL,
  ALTER COLUMN "latitude" DROP NOT NULL,
  ALTER COLUMN "longitude" DROP NOT NULL,
  DROP COLUMN "khan",
  DROP COLUMN "evCertified",
  DROP COLUMN "servesNormal",
  DROP COLUMN "placeholder";

CREATE INDEX "partner_garages_visible_latitude_longitude_idx"
  ON "partner_garages"("visible", "latitude", "longitude");
