-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "aSeguir" INTEGER NOT NULL DEFAULT 10;

-- AlterTable
ALTER TABLE "BlocoSalvo" ADD COLUMN     "antes" JSONB NOT NULL DEFAULT '[]';

