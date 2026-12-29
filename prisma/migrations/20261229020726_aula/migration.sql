-- AlterTable
ALTER TABLE "TV" ADD COLUMN     "aulaId" TEXT;

-- CreateTable
CREATE TABLE "Aula" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "treinoId" TEXT,
    "porId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "blocos" JSONB NOT NULL,
    "umPorVez" BOOLEAN NOT NULL DEFAULT false,
    "bloco" INTEGER NOT NULL DEFAULT 0,
    "exercicio" INTEGER NOT NULL DEFAULT 0,
    "comecaEm" TIMESTAMP(3) NOT NULL,
    "desde" TIMESTAMP(3) NOT NULL,
    "pausadaEm" TIMESTAMP(3),
    "descansoAte" TIMESTAMP(3),
    "toqueEm" TIMESTAMP(3) NOT NULL,
    "encerradaEm" TIMESTAMP(3),
    "versao" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Aula_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Aula_academiaId_encerradaEm_idx" ON "Aula"("academiaId", "encerradaEm");

-- CreateIndex
CREATE INDEX "Aula_treinoId_idx" ON "Aula"("treinoId");

-- CreateIndex
CREATE INDEX "TV_aulaId_idx" ON "TV"("aulaId");

-- AddForeignKey
ALTER TABLE "TV" ADD CONSTRAINT "TV_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aula" ADD CONSTRAINT "Aula_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aula" ADD CONSTRAINT "Aula_treinoId_fkey" FOREIGN KEY ("treinoId") REFERENCES "Treino"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aula" ADD CONSTRAINT "Aula_porId_fkey" FOREIGN KEY ("porId") REFERENCES "Conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

