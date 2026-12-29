-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "cor" TEXT NOT NULL DEFAULT 'laranja',
ADD COLUMN     "equipamentos" JSONB,
ADD COLUMN     "recado" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "relogio" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Horario" ADD COLUMN     "propaganda" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TV" ADD COLUMN     "manualPropaganda" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "padraoPropaganda" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Anuncio" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "texto" TEXT NOT NULL DEFAULT '',
    "segundos" INTEGER NOT NULL DEFAULT 8,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL,
    "validade" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Anuncio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Anuncio_academiaId_ordem_idx" ON "Anuncio"("academiaId", "ordem");

-- AddForeignKey
ALTER TABLE "Anuncio" ADD CONSTRAINT "Anuncio_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

