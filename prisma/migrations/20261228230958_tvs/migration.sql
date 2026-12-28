-- CreateEnum
CREATE TYPE "Som" AS ENUM ('FUNCIONANDO', 'SEM_SOM', 'NAO_ATIVADO');

-- CreateTable
CREATE TABLE "TV" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "chaveHash" TEXT NOT NULL,
    "som" "Som" NOT NULL DEFAULT 'NAO_ATIVADO',
    "vistaEm" TIMESTAMP(3) NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TV_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodigoTV" (
    "chaveHash" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CodigoTV_pkey" PRIMARY KEY ("chaveHash")
);

-- CreateIndex
CREATE UNIQUE INDEX "TV_chaveHash_key" ON "TV"("chaveHash");

-- CreateIndex
CREATE UNIQUE INDEX "TV_academiaId_nome_key" ON "TV"("academiaId", "nome");

-- CreateIndex
CREATE UNIQUE INDEX "CodigoTV_codigo_key" ON "CodigoTV"("codigo");

-- CreateIndex
CREATE INDEX "CodigoTV_expiraEm_idx" ON "CodigoTV"("expiraEm");

-- AddForeignKey
ALTER TABLE "TV" ADD CONSTRAINT "TV_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
