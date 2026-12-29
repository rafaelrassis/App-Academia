-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "arranjo" TEXT NOT NULL DEFAULT 'auto',
ADD COLUMN     "fundo" TEXT NOT NULL DEFAULT 'preto',
ADD COLUMN     "titulo" TEXT NOT NULL DEFAULT 'esquerda';

-- CreateTable
CREATE TABLE "Feriado" (
    "academiaId" TEXT NOT NULL,
    "data" TEXT NOT NULL,
    "mudancas" JSONB NOT NULL,

    CONSTRAINT "Feriado_pkey" PRIMARY KEY ("academiaId","data")
);

-- AddForeignKey
ALTER TABLE "Feriado" ADD CONSTRAINT "Feriado_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

