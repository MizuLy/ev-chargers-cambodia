-- AlterTable
ALTER TABLE "ev_stations" ADD COLUMN     "chargerType" TEXT,
ADD COLUMN     "googlePlaceId" TEXT,
ADD COLUMN     "operator" TEXT,
ADD COLUMN     "osmId" TEXT,
ADD COLUMN     "ownName" TEXT,
ADD COLUMN     "powerKw" DOUBLE PRECISION,
ADD COLUMN     "priceKhrPerKwh" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "gas_stations" (
    "id" SERIAL NOT NULL,
    "osmId" TEXT,
    "googlePlaceId" TEXT,
    "name" TEXT NOT NULL,
    "ownName" TEXT,
    "nameKm" TEXT,
    "brand" TEXT,
    "operator" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "hoursText" TEXT,
    "fuelTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "phone" TEXT,
    "address" TEXT,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL DEFAULT 'import',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gas_stations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "gas_stations_osmId_key" ON "gas_stations"("osmId");

-- CreateIndex
CREATE UNIQUE INDEX "gas_stations_googlePlaceId_key" ON "gas_stations"("googlePlaceId");

-- CreateIndex
CREATE INDEX "gas_stations_latitude_longitude_idx" ON "gas_stations"("latitude", "longitude");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "ev_stations_googlePlaceId_key" ON "ev_stations"("googlePlaceId");

-- CreateIndex
CREATE UNIQUE INDEX "ev_stations_osmId_key" ON "ev_stations"("osmId");

