-- AlterTable
ALTER TABLE "Academia" ADD COLUMN     "avisoAula" INTEGER NOT NULL DEFAULT 30;

-- AlterTable
ALTER TABLE "Anuncio" ADD COLUMN     "grupo" TEXT;

-- AlterTable
ALTER TABLE "Convite" ADD COLUMN     "soEdita" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Site" ADD COLUMN     "interesse" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Carga" (
    "alunoId" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "dia" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "peso" INTEGER NOT NULL,

    CONSTRAINT "Carga_pkey" PRIMARY KEY ("alunoId","chave","dia")
);

-- CreateTable
CREATE TABLE "Interessado" (
    "id" TEXT NOT NULL,
    "academiaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "mensagem" TEXT NOT NULL DEFAULT '',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondidoEm" TIMESTAMP(3),

    CONSTRAINT "Interessado_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Interessado_academiaId_criadoEm_idx" ON "Interessado"("academiaId", "criadoEm");

-- AddForeignKey
ALTER TABLE "Carga" ADD CONSTRAINT "Carga_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Interessado" ADD CONSTRAINT "Interessado_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "Academia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

