-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "fuso" TEXT NOT NULL DEFAULT 'America/Sao_Paulo';

-- AlterTable
ALTER TABLE "TV" ADD COLUMN     "manualAte" TIMESTAMP(3),
ADD COLUMN     "manualTreinoId" TEXT;

-- AlterTable
ALTER TABLE "Treino" ADD COLUMN     "envioAtualId" TEXT;

-- CreateTable
CREATE TABLE "Envio" (
    "id" TEXT NOT NULL,
    "treinoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "modalidade" TEXT NOT NULL,
    "blocos" JSONB NOT NULL,
    "em" TIMESTAMP(3) NOT NULL,
    "porId" TEXT NOT NULL,

    CONSTRAINT "Envio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Envio_treinoId_em_idx" ON "Envio"("treinoId", "em");

-- CreateIndex
CREATE INDEX "TV_manualTreinoId_idx" ON "TV"("manualTreinoId");

-- CreateIndex
CREATE UNIQUE INDEX "Treino_envioAtualId_key" ON "Treino"("envioAtualId");

-- AddForeignKey
ALTER TABLE "TV" ADD CONSTRAINT "TV_manualTreinoId_fkey" FOREIGN KEY ("manualTreinoId") REFERENCES "Treino"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Treino" ADD CONSTRAINT "Treino_envioAtualId_fkey" FOREIGN KEY ("envioAtualId") REFERENCES "Envio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Envio" ADD CONSTRAINT "Envio_treinoId_fkey" FOREIGN KEY ("treinoId") REFERENCES "Treino"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Envio" ADD CONSTRAINT "Envio_porId_fkey" FOREIGN KEY ("porId") REFERENCES "Conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

