-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "testeAte" TEXT;

-- CreateTable
CREATE TABLE "RegraDeTeste" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "dias" INTEGER NOT NULL,
    "tolerancia" INTEGER,

    CONSTRAINT "RegraDeTeste_pkey" PRIMARY KEY ("id")
);
