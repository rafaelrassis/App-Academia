-- AlterTable
ALTER TABLE "TV" ADD COLUMN     "padraoTreinoId" TEXT;

-- CreateTable
CREATE TABLE "Horario" (
    "id" TEXT NOT NULL,
    "tvId" TEXT NOT NULL,
    "dia" INTEGER,
    "data" TEXT,
    "ini" INTEGER NOT NULL,
    "fim" INTEGER NOT NULL,
    "treinoId" TEXT,

    CONSTRAINT "Horario_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Horario_tvId_dia_idx" ON "Horario"("tvId", "dia");

-- CreateIndex
CREATE INDEX "Horario_tvId_data_idx" ON "Horario"("tvId", "data");

-- CreateIndex
CREATE INDEX "Horario_treinoId_idx" ON "Horario"("treinoId");

-- AddForeignKey
ALTER TABLE "TV" ADD CONSTRAINT "TV_padraoTreinoId_fkey" FOREIGN KEY ("padraoTreinoId") REFERENCES "Treino"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Horario" ADD CONSTRAINT "Horario_tvId_fkey" FOREIGN KEY ("tvId") REFERENCES "TV"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Horario" ADD CONSTRAINT "Horario_treinoId_fkey" FOREIGN KEY ("treinoId") REFERENCES "Treino"("id") ON DELETE SET NULL ON UPDATE CASCADE;

