-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "logoId" TEXT,
ADD COLUMN     "logoPlaca" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "recadoAte" TIMESTAMP(3),
ADD COLUMN     "recadoHora" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "recadoPor" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "Convite" (
    "hash" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiraEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Convite_pkey" PRIMARY KEY ("hash")
);

-- CreateTable
CREATE TABLE "Logo" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "dados" BYTEA NOT NULL,

    CONSTRAINT "Logo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Convite_academiaId_idx" ON "Convite"("academiaId");

-- CreateIndex
CREATE INDEX "Logo_academiaId_idx" ON "Logo"("academiaId");

-- CreateIndex
CREATE INDEX "Aula_academiaId_comecaEm_idx" ON "Aula"("academiaId", "comecaEm");

-- AddForeignKey
ALTER TABLE "Convite" ADD CONSTRAINT "Convite_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Logo" ADD CONSTRAINT "Logo_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

