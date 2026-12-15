-- AlterTable
ALTER TABLE "repair_benchmarks" ADD COLUMN     "models" TEXT[] DEFAULT ARRAY[]::TEXT[];

