-- AlterTable
ALTER TABLE "Aula" ADD COLUMN     "avisadaEm" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Conta" ADD COLUMN     "cref" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "soEdita" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TV" ADD COLUMN     "lote" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "FotoDeConta" (
    "id" TEXT NOT NULL,
    "contaId" TEXT NOT NULL,
    "dados" BYTEA NOT NULL,

    CONSTRAINT "FotoDeConta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aparelho" (
    "endereco" TEXT NOT NULL,
    "contaId" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Aparelho_pkey" PRIMARY KEY ("endereco")
);

-- CreateTable
CREATE TABLE "ChaveDeAviso" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "publica" TEXT NOT NULL,
    "privada" TEXT NOT NULL,

    CONSTRAINT "ChaveDeAviso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Exibicao" (
    "academiaId" TEXT NOT NULL,
    "dia" TEXT NOT NULL,
    "anuncioId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "anunciante" TEXT NOT NULL,
    "vezes" INTEGER NOT NULL,
    "segundos" INTEGER NOT NULL,

    CONSTRAINT "Exibicao_pkey" PRIMARY KEY ("academiaId","dia","anuncioId")
);

-- CreateIndex
CREATE UNIQUE INDEX "FotoDeConta_contaId_key" ON "FotoDeConta"("contaId");

-- CreateIndex
CREATE INDEX "Aparelho_contaId_idx" ON "Aparelho"("contaId");

-- AddForeignKey
ALTER TABLE "FotoDeConta" ADD CONSTRAINT "FotoDeConta_contaId_fkey" FOREIGN KEY ("contaId") REFERENCES "Conta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aparelho" ADD CONSTRAINT "Aparelho_contaId_fkey" FOREIGN KEY ("contaId") REFERENCES "Conta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exibicao" ADD CONSTRAINT "Exibicao_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

