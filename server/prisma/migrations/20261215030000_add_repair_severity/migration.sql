-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('MINOR', 'MODERATE', 'MAJOR');

-- DropIndex
DROP INDEX "repair_benchmarks_slug_key";

-- AlterTable
ALTER TABLE "repair_benchmarks" ADD COLUMN     "severity" "Severity" NOT NULL DEFAULT 'MODERATE';

-- CreateIndex
CREATE UNIQUE INDEX "repair_benchmarks_slug_severity_key" ON "repair_benchmarks"("slug", "severity");

