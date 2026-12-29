-- AlterTable
ALTER TABLE "Conta" ADD COLUMN     "equipe" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "DocumentoNovo" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "porId" TEXT NOT NULL,
    "arquivo" TEXT NOT NULL,
    "tamanho" INTEGER NOT NULL,
    "hash" TEXT NOT NULL,
    "dados" BYTEA,
    "em" TIMESTAMP(3) NOT NULL,
    "liberadoEm" TIMESTAMP(3),

    CONSTRAINT "DocumentoNovo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DocumentoNovo_liberadoEm_em_idx" ON "DocumentoNovo"("liberadoEm", "em");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentoNovo_academiaId_hash_key" ON "DocumentoNovo"("academiaId", "hash");

-- AddForeignKey
ALTER TABLE "DocumentoNovo" ADD CONSTRAINT "DocumentoNovo_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoNovo" ADD CONSTRAINT "DocumentoNovo_porId_fkey" FOREIGN KEY ("porId") REFERENCES "Conta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

