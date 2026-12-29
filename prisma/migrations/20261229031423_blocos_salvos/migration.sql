-- CreateTable
CREATE TABLE "BlocoSalvo" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "chave" TEXT,
    "formato" TEXT NOT NULL,
    "minutos" INTEGER,
    "exercicios" JSONB NOT NULL,
    "trava" TEXT,
    "porId" TEXT NOT NULL,
    "salvoEm" TIMESTAMP(3) NOT NULL,
    "mudadoPorId" TEXT NOT NULL,
    "mudadoEm" TIMESTAMP(3) NOT NULL,
    "removidoEm" TIMESTAMP(3),

    CONSTRAINT "BlocoSalvo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BlocoSalvo_academiaId_chave_key" ON "BlocoSalvo"("academiaId", "chave");

-- AddForeignKey
ALTER TABLE "BlocoSalvo" ADD CONSTRAINT "BlocoSalvo_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlocoSalvo" ADD CONSTRAINT "BlocoSalvo_porId_fkey" FOREIGN KEY ("porId") REFERENCES "Conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlocoSalvo" ADD CONSTRAINT "BlocoSalvo_mudadoPorId_fkey" FOREIGN KEY ("mudadoPorId") REFERENCES "Conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

