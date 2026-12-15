-- CreateTable
CREATE TABLE "used_car_values" (
    "id" SERIAL NOT NULL,
    "brand" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "yearFrom" INTEGER NOT NULL,
    "yearTo" INTEGER NOT NULL,
    "marketMinUsd" INTEGER NOT NULL,
    "marketMaxUsd" INTEGER NOT NULL,
    "placeholder" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "used_car_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repair_benchmarks" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "car" TEXT NOT NULL,
    "repair" TEXT NOT NULL,
    "fairMinUsd" INTEGER NOT NULL,
    "fairMaxUsd" INTEGER NOT NULL,
    "overchargeAboveUsd" INTEGER NOT NULL,
    "placeholder" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repair_benchmarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partner_garages" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "khan" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "phone" TEXT NOT NULL,
    "evCertified" BOOLEAN NOT NULL DEFAULT false,
    "placeholder" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "partner_garages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "used_car_values_brand_model_yearFrom_yearTo_key" ON "used_car_values"("brand", "model", "yearFrom", "yearTo");

-- CreateIndex
CREATE UNIQUE INDEX "repair_benchmarks_slug_key" ON "repair_benchmarks"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "partner_garages_code_key" ON "partner_garages"("code");
