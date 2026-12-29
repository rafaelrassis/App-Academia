-- AlterTable
ALTER TABLE "Treino" ADD COLUMN     "importacaoId" TEXT;

-- CreateTable
CREATE TABLE "DiaDeTreino" (
    "treinoId" TEXT NOT NULL,
    "data" TEXT NOT NULL,

    CONSTRAINT "DiaDeTreino_pkey" PRIMARY KEY ("treinoId","data")
);

-- CreateTable
CREATE TABLE "Importacao" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "arquivo" TEXT NOT NULL,
    "porId" TEXT NOT NULL,
    "em" TIMESTAMP(3) NOT NULL,
    "desfeitaEm" TIMESTAMP(3),

    CONSTRAINT "Importacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiaDeTreino_data_idx" ON "DiaDeTreino"("data");

-- CreateIndex
CREATE INDEX "Importacao_academiaId_em_idx" ON "Importacao"("academiaId", "em");

-- CreateIndex
CREATE INDEX "Treino_importacaoId_idx" ON "Treino"("importacaoId");

-- AddForeignKey
ALTER TABLE "Treino" ADD CONSTRAINT "Treino_importacaoId_fkey" FOREIGN KEY ("importacaoId") REFERENCES "Importacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiaDeTreino" ADD CONSTRAINT "DiaDeTreino_treinoId_fkey" FOREIGN KEY ("treinoId") REFERENCES "Treino"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Importacao" ADD CONSTRAINT "Importacao_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Importacao" ADD CONSTRAINT "Importacao_porId_fkey" FOREIGN KEY ("porId") REFERENCES "Conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

