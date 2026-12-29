-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "qrTreino" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TV" ADD COLUMN     "publico" TEXT NOT NULL DEFAULT substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 16);

-- CreateIndex
CREATE UNIQUE INDEX "TV_publico_key" ON "TV"("publico");

