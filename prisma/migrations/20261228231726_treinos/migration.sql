-- CreateTable
CREATE TABLE "Treino" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "modalidade" TEXT NOT NULL,
    "blocos" JSONB NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "mudadoEm" TIMESTAMP(3) NOT NULL,
    "mudadoPorId" TEXT NOT NULL,
    "arquivadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Treino_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Treino_academiaId_arquivadoEm_idx" ON "Treino"("academiaId", "arquivadoEm");

-- AddForeignKey
ALTER TABLE "Treino" ADD CONSTRAINT "Treino_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Treino" ADD CONSTRAINT "Treino_mudadoPorId_fkey" FOREIGN KEY ("mudadoPorId") REFERENCES "Conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
