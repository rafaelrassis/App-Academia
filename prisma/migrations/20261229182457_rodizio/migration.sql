-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "rodizio" INTEGER NOT NULL DEFAULT 30;

-- AlterTable
ALTER TABLE "Horario" ADD COLUMN     "mais" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "TV" ADD COLUMN     "manualMais" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "padraoMais" TEXT[] DEFAULT ARRAY[]::TEXT[];

